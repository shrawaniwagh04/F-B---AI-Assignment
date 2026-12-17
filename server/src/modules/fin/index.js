// MOD-13 FIN module object (FIN design Sections 5–7): ledger, payments and the signed webhook
// (slot 3), settlement, payouts, refunds, reversals, rewards and reads (slot 6). Incident money
// (FIN-T-08) comes with MOD-10 in slot 10; reconciliation (FIN-T-14) with MOD-12 in slot 13.

import { on } from '../../core/bus.js';
import { finRoutes } from './routes.js';
import { settleJob, onStatusChanged } from './settle.js';
import { payoutJob } from './payouts.js';

export default {
  code: 'fin',
  routes: finRoutes,
  init: () => {
    // FIN design 5.2: a lunch that turns final after its day's settlement run is settled at once.
    on('meal.statusChanged', onStatusChanged, 'fin.settleLateFinal');
  },
  jobs: [settleJob, payoutJob],
};
