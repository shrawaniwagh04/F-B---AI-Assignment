// core/money.js: money is always an integer number of paise (FIN-RL-04, DESIGN.md Section 3).
// Never floats. Rounding is half-up to the paisa (Q-51 interim default).

const MAX_PAISE = Number.MAX_SAFE_INTEGER;

/** Throw unless `value` is a safe integer number of paise. */
export function assertPaise(value, name = 'amount') {
  if (!Number.isSafeInteger(value)) throw new TypeError(`${name} must be an integer number of paise, got ${value}`);
  return value;
}

/** Whole rupees (as entered by a cook) to paise. */
export function rupeesToPaise(rupees) {
  if (!Number.isSafeInteger(rupees)) throw new TypeError(`Rupees must be a whole number, got ${rupees}`);
  return assertPaise(rupees * 100);
}

/**
 * round(a × b ÷ c) with half-up rounding (away from zero at exactly .5), in exact
 * integer arithmetic. All inputs are integers; c must not be 0.
 */
export function mulDivHalfUp(a, b, c) {
  for (const [n, v] of [['a', a], ['b', b], ['c', c]]) {
    if (!Number.isSafeInteger(v)) throw new TypeError(`${n} must be an integer, got ${v}`);
  }
  if (c === 0) throw new RangeError('Division by zero');
  let num = BigInt(a) * BigInt(b);
  let den = BigInt(c);
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const neg = num < 0n;
  const abs = neg ? -num : num;
  const q = abs / den;
  const rounded = abs % den * 2n >= den ? q + 1n : q;
  const result = Number(neg ? -rounded : rounded);
  if (!Number.isSafeInteger(result)) throw new RangeError('Result is too large');
  return result;
}

/**
 * Round a value given in fractional paise to whole paise, half-up.
 * Accepts integers and exact decimal strings ("12.5"); for floats use mulDivHalfUp instead.
 */
export function roundHalfUp(value) {
  if (Number.isInteger(value)) return assertPaise(value);
  const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(String(value));
  if (!m) throw new TypeError(`Cannot round ${value}`);
  const frac = m[3] ?? '';
  const den = 10 ** Math.min(frac.length, 15);
  const num = Number(m[2]) * den + Number(frac.slice(0, 15) || 0);
  return mulDivHalfUp(m[1] ? -num : num, 1, den);
}

/** `percent`% of `paise`, rounded half-up to the paisa. Percent may be a decimal like 2.5. */
export function percentOf(paise, percent) {
  assertPaise(paise);
  if (!/^-?\d+(\.\d{1,6})?$/.test(String(percent))) throw new TypeError(`Bad percent: ${percent}`);
  const [whole, frac = ''] = String(percent).split('.');
  const scale = 10 ** frac.length;
  const pctScaled = Number(whole) * scale + (whole.startsWith('-') ? -1 : 1) * Number(frac || 0);
  return mulDivHalfUp(paise, pctScaled, 100 * scale);
}

/** Sum of paise amounts, checked. */
export function sum(amounts) {
  let total = 0;
  for (const a of amounts) total += assertPaise(a);
  if (!Number.isSafeInteger(total) || Math.abs(total) > MAX_PAISE) throw new RangeError('Total is too large');
  return total;
}

/** Indian digit grouping: 1234567 → "12,34,567". */
function groupIndian(digits) {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

/**
 * Format paise as rupees for display: 123450 → "₹1,234.50"; -5000 → "-₹50.00".
 * Options: { symbol: true, paise: true } — paise:false drops ".00" when whole.
 */
export function formatRupees(paise, { symbol = true, paise: showPaise = true } = {}) {
  assertPaise(paise);
  const neg = paise < 0;
  const abs = Math.abs(paise);
  const rupees = groupIndian(String(Math.floor(abs / 100)));
  const p = String(abs % 100).padStart(2, '0');
  const body = showPaise || p !== '00' ? `${rupees}.${p}` : rupees;
  return `${neg ? '-' : ''}${symbol ? '₹' : ''}${body}`;
}

export const money = { assertPaise, rupeesToPaise, mulDivHalfUp, roundHalfUp, percentOf, sum, formatRupees };
export default money;
