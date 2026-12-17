// Every setting key, with type, default, range and description (DESIGN.md Section 5).
// Each module adds its own keys here in its build slot; Ops edits them on OPS-S06.
// Keys are "<module>.<name>". Defaults that stand in for an open question are listed in
// DESIGN.md Section 9 (Interim Defaults Register).

export const SETTINGS = [
  // --- Core (DESIGN.md Section 2) ---
  {
    key: 'cutoff.minutesBeforeCooking',
    type: 'int',
    default: 15,
    min: 0,
    max: 240,
    description:
      "Meals for a day lock this many minutes before the cook's start time; a request at the cut-off is late (D-02, D-10)",
  },

  // --- MOD-01 IAM (IAM design Section 3) ---
  {
    key: 'iam.otpTtlSeconds',
    type: 'int',
    default: 300,
    min: 30,
    max: 3600,
    description:
      'A login or sign-up code expires this many seconds after it is sent; a code used at the expiry time is refused (Until Q-36 is answered: phone + 6-digit OTP)',
  },

  // --- MOD-02 COOK (COOK design Section 3) ---
  {
    key: 'cook.defaultCookingStartTime',
    type: 'time',
    default: '09:00',
    description:
      "Cooking start time (IST) given to a new cook profile; each cook can change their own between 06:00 and 11:00. The day's cut-off is this time minus cutoff.minutesBeforeCooking (Until Q-11b is answered; D-10)",
  },
  {
    key: 'cook.menuPublishDeadline',
    type: 'string',
    default: 'FRI 18:00',
    pattern: '^(MON|TUE|WED|THU|FRI|SAT|SUN) ([01]\\d|2[0-3]):[0-5]\\d$',
    description:
      "Weekday and IST time by which next week's menu is due; active cooks with no published menu then raise menu.missing (Until Q-14 is answered)",
  },
  {
    key: 'cook.dietCapabilityCodes',
    type: 'list',
    default: ['JAIN', 'VEG', 'NO_PEANUT', 'NO_TREE_NUT', 'NO_DAIRY', 'NO_GLUTEN', 'NO_SOY', 'NO_SESAME', 'NO_EGG'],
    min: 1,
    description:
      'Dietary needs a cook can declare they always meet; subscriber need X matches capability X (JAIN, VEG) or NO_X (allergens). Jain implies veg (Until Q-05 is answered)',
  },

  // --- MOD-03 SUB (SUB design Section 3, 7) ---
  {
    key: 'sub.searchRadiusKm',
    type: 'number',
    default: 5,
    min: 0.5,
    max: 50,
    description: "Search shows active cooks within this straight-line distance (km) of the delivery address; a subscription's address must be within it (Until Q-01 is answered)",
  },
  {
    key: 'sub.paymentHoldMinutes',
    type: 'int',
    default: 15,
    min: 1,
    max: 120,
    description: 'Meals of an unpaid purchase hold the cook\'s capacity for this many minutes; then the hold is released and the purchase expires (SUB design 5.3)',
  },
  {
    key: 'sub.renewOfferFromDay',
    type: 'int',
    default: 25,
    min: 1,
    max: 28,
    description: '"Renew for next month" is offered from this day of the month; there is no auto-renew (Until Q-40 is answered)',
  },

  // --- MOD-05 CHG (CHG design Section 3) ---
  {
    key: 'chg.pauseMaxWorkingDays',
    type: 'int',
    default: 20,
    min: 1,
    max: 60,
    description: 'A pause covers 1 to this many working days; paused lunches are credited and the end date does not move (Until Q-09 is answered)',
  },

  // --- MOD-06 ORD (ORD design Section 3, 5.6) ---
  {
    key: 'ord.rank.priorWeight',
    type: 'number',
    default: 5,
    min: 0,
    max: 100,
    description: "Ranking: how many 'average' ratings each cook starts with, so a few ratings don't swing the order (Until Q-27 is answered)",
  },
  {
    key: 'ord.rank.newCookBoost',
    type: 'number',
    default: 0.5,
    min: 0,
    max: 5,
    description: 'Ranking: extra score a brand-new cook gets, falling to 0 over ord.rank.newCookDays (FR-62; Until Q-27 is answered)',
  },
  {
    key: 'ord.rank.newCookDays',
    type: 'int',
    default: 30,
    min: 1,
    max: 365,
    description: 'Ranking: days after joining over which the new-cook boost fades out (Until Q-27 is answered)',
  },

  // --- MOD-13 FIN, used by COOK for the price split (D-09) ---
  {
    key: 'fin.commissionPercent',
    type: 'number',
    default: 10,
    min: 0,
    max: 100,
    description:
      "Dabba's commission per meal, added on top of the cook's price: customer pays cook price + this percent, cook gets 100% of their price (D-04, D-09)",
  },
  {
    key: 'bkp.distanceFrom',
    type: 'enum',
    values: ['DELIVERY_ADDRESS'],
    default: 'DELIVERY_ADDRESS',
    description: "Backup cooks are ranked by distance from the lunch's delivery address (Until Q-19c is answered)",
  },
  {
    key: 'bkp.maxDistanceKm',
    type: 'number',
    default: 8,
    min: 0,
    max: 50,
    description: 'Backup cooks further than this from the delivery address are not used (late delivery); 0 = no limit. Design proposal to confirm with the client (BKP design 3)',
  },
  {
    key: 'dlv.deliverBy',
    type: 'time',
    default: '12:30',
    description: 'Lunch is delivered by this time (D-18); ops can place an unfulfilled lunch by hand only before it (BKP design 5.3)',
  },
  {
    key: 'fin.nonBillableMode',
    type: 'enum',
    values: ['CREDIT'],
    default: 'CREDIT',
    description: 'Not-billable lunches (skipped, paused, failed, not made, cancelled by Dabba) go to Dabba credit, used first on the next purchase; finance can refund credit (Until Q-13 is answered)',
  },
  {
    key: 'fin.dailySettlementTime',
    type: 'time',
    default: '18:00',
    description: "Daily time (IST) at which the day's final lunches are charged or credited and cooks' earnings posted (FIN design 5.2)",
  },
  {
    key: 'fin.payoutDay',
    type: 'enum',
    values: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    default: 'MON',
    description: 'Weekday on which cook payouts for the previous Monday–Sunday are made (Until Q-17 is answered)',
  },
  {
    key: 'fin.payoutTime',
    type: 'time',
    default: '10:00',
    description: 'Time (IST) of the weekly payout run (Until Q-17 is answered)',
  },
  {
    key: 'fin.gateway',
    type: 'enum',
    values: ['MOCK'],
    default: 'MOCK',
    description: 'Payment gateway adapter in use; MOCK (signed test callbacks) until the client chooses a gateway (FIN design 3)',
  },
];

export default SETTINGS;
