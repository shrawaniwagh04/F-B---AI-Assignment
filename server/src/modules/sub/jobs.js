// MOD-03 SUB jobs (SUB design Section 7): expireHolds every tick (SUB-T-10), endSubscriptions at
// 00:10 daily (SUB-T-14).

import { expireHolds } from './purchase.js';
import { endSubscriptions } from './service.js';

export const expireHoldsJob = { name: 'sub.expireHolds', schedule: { everyTick: true }, run: () => expireHolds() };
export const endSubscriptionsJob = { name: 'sub.endSubscriptions', schedule: { daily: '00:10' }, run: () => endSubscriptions() };

export default [expireHoldsJob, endSubscriptionsJob];
