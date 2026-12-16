// MOD-06 ORD service object for other modules (ORD design 5.1). Status writes go through
// transition(); meals go onto a cook only through tryAssign() and its wrappers.

import * as capacity from './capacity.js';
import { transition, canMove, FINAL } from './status.js';
import { refreshDietSnapshots } from './meals.js';
import * as repo from './repo.js';

/** Ranking score for search order (ORD-WF-06); ORD's init() installs rank.js (ORD-T-12). */
let rankImpl = () => 0;
export function setRankScore(fn) {
  rankImpl = fn ?? (() => 0);
}
export const rankScore = (cookId) => rankImpl(cookId);

export const ord = {
  transition,
  canMove,
  FINAL,
  tryAssign: capacity.tryAssign,
  holdMeal: capacity.holdMeal,
  confirmHeld: capacity.confirmHeld,
  releaseHeld: capacity.releaseHeld,
  assignMeal: capacity.assignMeal,
  reschedule: capacity.reschedule,
  moveToCook: capacity.moveToCook,
  setDayAddress: capacity.setDayAddress,
  committed: capacity.committed,
  spare: capacity.spare,
  maxCommittedFrom: capacity.maxCommittedFrom,
  setUnavailabilityCheck: capacity.setUnavailabilityCheck,
  refreshDietSnapshots,
  rankScore,
  mealById: (id, conn) => repo.mealById(id, conn),
  mealOf: (subscriberId, date, conn) => repo.mealOf(subscriberId, date, conn),
  meals: (filter, conn) => repo.list(filter, conn),
  events: (mealId, conn) => repo.eventsOf(mealId, conn),
  setSettled: (id, at, conn) => repo.setSettled(id, at, conn),
};

export default ord;
