// MOD-01 IAM: role → app map (IAM design Section 4, IAM-RL-01). A code constant, not a setting.
// One role per account (Q-38 default). FINANCE uses the Ops app (Q-30 default).

export const ROLE_APP = Object.freeze({
  SUBSCRIBER: 'CUSTOMER',
  COOK: 'COOK',
  RIDER: 'RIDER',
  OPS: 'OPS',
  FINANCE: 'OPS',
});

export const APPS = Object.freeze(['CUSTOMER', 'COOK', 'RIDER', 'OPS']);

/** Roles ops may create through POST /admin/users (IAM-WF-02, Q-37 default). */
export const STAFF_ROLES = Object.freeze(['COOK', 'RIDER', 'OPS', 'FINANCE']);

/** Session life per app (IAM design 5.2): 30 days on customer, cook and rider phones; 12 hours for ops and finance. */
export const SESSION_TTL_MS = Object.freeze({
  CUSTOMER: 30 * 24 * 3600_000,
  COOK: 30 * 24 * 3600_000,
  RIDER: 30 * 24 * 3600_000,
  OPS: 12 * 3600_000,
});

export function canUseApp(role, app) {
  return ROLE_APP[role] === app;
}
