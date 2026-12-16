// core/phone.js: phone numbers in E.164 (IAM design Section 4; IAM-T-02).
// The phone number is the login identifier (Q-36 default) and a trial identity key
// (Q-07 default), so every module stores and compares it in one form: "+<digits>".
//
// Numbers without a country code are taken as Indian (+91): Dabba launches in one
// Indian city (Q-01 default; money in rupees, time in IST).

const DEFAULT_COUNTRY_CODE = '91';

/**
 * Normalise a phone number to E.164, or return null if it is not a valid number.
 *   "98000 00030"      → "+919800000030"
 *   "098000-00030"     → "+919800000030"
 *   "+91 98000 00030"  → "+919800000030"
 *   "919800000030"     → "+919800000030"
 */
export function normalizePhone(input) {
  if (typeof input !== 'string') return null;
  const s = input.trim();
  if (!/^\+?[\d\s\-().]+$/.test(s)) return null;
  const hasPlus = s.startsWith('+');
  let digits = s.replace(/\D/g, '');
  if (!hasPlus) {
    if (digits.length === 11 && digits.startsWith('0')) digits = DEFAULT_COUNTRY_CODE + digits.slice(1);
    else if (digits.length === 10) digits = DEFAULT_COUNTRY_CODE + digits;
    else if (!(digits.length === 12 && digits.startsWith(DEFAULT_COUNTRY_CODE))) return null;
  }
  // E.164: at most 15 digits, no leading zero in the country code.
  if (digits.length < 8 || digits.length > 15 || digits.startsWith('0')) return null;
  // Indian mobile numbers: 10 digits starting 6–9.
  if (digits.startsWith(DEFAULT_COUNTRY_CODE) && digits.length === 12 && !/^[6-9]/.test(digits.slice(2))) return null;
  return `+${digits}`;
}

export default normalizePhone;
