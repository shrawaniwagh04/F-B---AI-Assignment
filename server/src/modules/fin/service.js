// MOD-13 FIN service object for other modules (FIN design 5.1, 5.2, 5.6; FIN-T-09).

import { creditBalance, post, balance, postAdvance, reverse } from './ledger.js';
import { createPayment } from './payments.js';
import { settleMeal } from './settle.js';
import { postReferralReward } from './rewards.js';

export const fin = { createPayment, creditBalance, post, balance, postAdvance, reverse, settleMeal, postReferralReward };
export default fin;
