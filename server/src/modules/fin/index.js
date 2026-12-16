// MOD-13 FIN module object (FIN design Sections 5–7). Slot 3 builds FIN-T-01 – T-04: ledger core,
// gateway adapter with the mock gateway, payments and the signed webhook.

import { finRoutes } from './routes.js';

export default {
  code: 'fin',
  routes: finRoutes,
  jobs: [],
};
