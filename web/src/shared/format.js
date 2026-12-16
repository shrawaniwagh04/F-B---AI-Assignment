// Display formatting. Money arrives from the server in integer paise (…Paise fields)
// and is never calculated in the app (SEC-B10). Times are shown in IST.

const IST = 'Asia/Kolkata';

function groupIndian(digits) {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  return `${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`;
}

/** 123450 → "₹1,234.50". Options: { paise: false } drops ".00" on whole rupees. */
export function formatRupees(paise, { symbol = true, paise: showPaise = true } = {}) {
  if (!Number.isSafeInteger(paise)) return '—';
  const abs = Math.abs(paise);
  const rupees = groupIndian(String(Math.floor(abs / 100)));
  const p = String(abs % 100).padStart(2, '0');
  const body = showPaise || p !== '00' ? `${rupees}.${p}` : rupees;
  return `${paise < 0 ? '-' : ''}${symbol ? '₹' : ''}${body}`;
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: IST, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: IST, hour: '2-digit', minute: '2-digit', hour12: true });

/** "YYYY-MM-DD" (an IST business date) → "Mon, 14 Dec 2026". */
export function formatDate(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!m) return '—';
  // Noon IST on that date, so the weekday is right whatever the browser's time zone.
  return dateFmt.format(new Date(`${date}T06:30:00Z`));
}

/** ISO UTC instant → "09:00 am" in IST. */
export function formatTime(iso) {
  const d = new Date(iso ?? '');
  return Number.isNaN(d.getTime()) ? '—' : timeFmt.format(d);
}

/** ISO UTC instant → "Mon, 14 Dec 2026, 09:00 am" in IST. */
export function formatDateTime(iso) {
  const d = new Date(iso ?? '');
  if (Number.isNaN(d.getTime())) return '—';
  return `${dateFmt.format(d)}, ${timeFmt.format(d)}`;
}

/** Distance in km, one decimal: 4.96 → "5.0 km". */
export function formatKm(km) {
  return Number.isFinite(km) ? `${km.toFixed(1)} km` : '—';
}
