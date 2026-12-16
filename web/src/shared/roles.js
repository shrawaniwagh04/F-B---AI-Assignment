// Role → route area (IAM design Section 4). The server refuses other areas' data;
// this map only decides where to send a user after login.
export const ROLE_AREA = {
  SUBSCRIBER: 'customer',
  COOK: 'cook',
  RIDER: 'rider',
  OPS: 'ops',
  FINANCE: 'ops',
};

export const AREA_ROLES = {
  customer: ['SUBSCRIBER'],
  cook: ['COOK'],
  rider: ['RIDER'],
  ops: ['OPS', 'FINANCE'],
};

export function areaFor(role) {
  return ROLE_AREA[role] ?? null;
}
