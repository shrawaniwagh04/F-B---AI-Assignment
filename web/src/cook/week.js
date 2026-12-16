// Week helpers for the cook menu screen (COOK-S03). Dates are IST business dates "YYYY-MM-DD"
// that come from the server (never the phone's clock, D-10); these only add days to them.

export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday–Friday of the week starting `weekStart` (D-16). */
export function weekDates(weekStart) {
  return [0, 1, 2, 3, 4].map((i) => addDays(weekStart, i));
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
