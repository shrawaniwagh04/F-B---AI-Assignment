// BKP-S03 Meal banner (BKP-T-13; BKP design 5.4, BKP-WF-04, Q-45 default: told, not asked).
// Shown on a lunch that moved to a backup cook, or that no cook could make.
import { formatRupees } from '../../shared/format.js';

const REASON = { SICK: 'is unwell', GAS_EMPTY: 'has no gas', FESTIVAL: 'is off for a festival', OTHER: 'is unavailable', DEACTIVATED: 'is no longer with Dabba' };

export function BackupBanner({ meal }) {
  if (meal.unfulfilled) {
    return (
      <p className="banner error">
        No cook could make this lunch. You won't be charged; {formatRupees(meal.mealPricePaise, { paise: false })} is returned to your Dabba balance.
      </p>
    );
  }
  if (!meal.backup) return null;
  return (
    <p className="banner">
      Your cook{meal.backup.fromCookName ? ` ${meal.backup.fromCookName}` : ''} {REASON[meal.backup.reason] ?? 'is unavailable'} this day, so another cook makes this lunch. You pay the same.
    </p>
  );
}
