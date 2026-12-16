// MOD-02 COOK module object (COOK design Sections 5–7): routes, the user.created listener that
// makes an empty cook profile (COOK-T-03, after commit), and the menuDeadline job (COOK-T-13).

import { on } from '../../core/bus.js';
import { cookRoutes } from './routes.js';
import { onUserCreated } from './service.js';
import jobs from './jobs.js';

export default {
  code: 'cook',
  routes: cookRoutes,
  init: () => {
    on('user.created', onUserCreated, 'cook.onUserCreated');
  },
  jobs,
};
