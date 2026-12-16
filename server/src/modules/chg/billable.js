// MOD-05 CHG billable rule (CHG-T-11, CHG design 5.6; CHG-RL-05, FR-15, D-03, D-11, D-14, D-20).
// The single rule MOD-13 uses to decide whether the customer pays for a meal.
//   DELIVERED (on time, late or wrong)  → billable (late/wrong is then refunded in full by MOD-10, D-20)
//   CANCELLED_LATE                       → billable; the cook is paid in full (D-03, D-11)
//   SKIPPED, PAUSED, FAILED, UNFULFILLED, CANCELLED_BY_OPS → not billable
//   Trial meals                          → never billable to the customer (Dabba pays the cook, MOD-04)
// Statuses that are not final yet → null.

const BILLABLE = new Set(['DELIVERED', 'CANCELLED_LATE']);
const NOT_BILLABLE = new Set(['SKIPPED', 'PAUSED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS']);

export function billable(meal) {
  if (BILLABLE.has(meal.status)) return !meal.trial_id;
  if (NOT_BILLABLE.has(meal.status)) return false;
  return null;
}

/**
 * Does the cook who made it earn their price? Yes for DELIVERED and CANCELLED_LATE (trial meals only
 * when DELIVERED); FAILED yes unless MOD-10 finds the cook at fault (BR-07); otherwise no.
 */
export function cookEarns(meal, { cookAtFault = false } = {}) {
  if (meal.trial_id) return meal.status === 'DELIVERED';
  if (BILLABLE.has(meal.status)) return true;
  if (meal.status === 'FAILED') return !cookAtFault;
  return false;
}

export const chgBilling = { billable, cookEarns };
export default billable;
