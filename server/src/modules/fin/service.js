// MOD-13 FIN service object for other modules (FIN design 5.1, 5.6).

import { creditBalance, post, balance, postAdvance } from './ledger.js';
import { createPayment } from './payments.js';

export const fin = { createPayment, creditBalance, post, balance, postAdvance };
export default fin;
