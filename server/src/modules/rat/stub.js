// TEMPORARY STUB (PLAN.md Section 4): "Rating summary returns New", used by the cook page
// (COOK-T-11), SUB search and ORD ranking. Removed by RAT-T-03 (slot 12), which reads real ratings.
// Tests may stand in rating data with setRatingStats() until then (ORD-AC-06 fixture).

let stats = () => null; // cookId → { count, sum } | null

/** → { label, average, count } for a cook. */
export function ratingSummary(cookId) {
  const s = stats(cookId);
  return s?.count ? { label: null, average: Math.round((s.sum / s.count) * 10) / 10, count: s.count } : { label: 'New', average: null, count: 0 };
}

/** Count and sum of visible scores for one cook → { count, sum }. */
export function ratingStats(cookId) {
  return stats(cookId) ?? { count: 0, sum: 0 };
}

/** Tests: stand in rating data until RAT is built. */
export function setRatingStats(fn) {
  stats = fn ?? (() => null);
}

export const rat = { ratingSummary, ratingStats };
export default rat;
