// Turn an ApiError into one line for the customer (SUB screens).
import { formatDate } from '../../shared/format.js';

export function explain(err) {
  if (!err) return null;
  if (err.code === 'CAPACITY_FULL') return `The cook is full on ${(err.details.dates ?? []).map(formatDate).join(', ')}.`;
  if (err.code === 'DIET_MISMATCH') return 'This cook does not list every dietary need on this subscription. Tick "I understand" to go ahead.';
  if (err.code === 'DUPLICATE') return 'Someone on this subscription already has lunch booked for these dates.';
  if (err.code === 'NOT_WORKING_DAY') return 'There are no working days left in that month. Pick a later start date.';
  return err.details?.problems?.map((p) => `${p.field}: ${p.issue}`).join('; ') || err.message;
}
