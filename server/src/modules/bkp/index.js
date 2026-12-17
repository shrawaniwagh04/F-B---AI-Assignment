// MOD-07 BKP module object (BKP design Sections 5–7): routes, the unavailability check ORD uses for
// backup assignment, the GET /meals backup note, and listeners for deactivation and new subscriptions.

import { on } from '../../core/bus.js';
import { ord } from '../ord/service.js';
import { setBackupInfo } from '../ord/reads.js';
import { bkpRoutes } from './routes.js';
import { isUnavailable, onUserDeactivated, onSubscriptionActivated } from './service.js';
import { backupInfo } from './notify.js';

export default {
  code: 'bkp',
  routes: bkpRoutes,
  init: () => {
    ord.setUnavailabilityCheck(isUnavailable);
    setBackupInfo(backupInfo);
    on('user.deactivated', onUserDeactivated, 'bkp.backupOnDeactivation');
    on('subscription.activated', onSubscriptionActivated, 'bkp.backupNewMealsOnDayOff');
  },
  jobs: [],
};
