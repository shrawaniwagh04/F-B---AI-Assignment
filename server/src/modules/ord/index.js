// MOD-06 ORD module object (ORD design Sections 5–7): routes, jobs (lockMeals, mealIntegrityCheck,
// rebuildRanking) and listeners (diet snapshots, cut-off changes, ranking rebuilds).

import { on } from '../../core/bus.js';
import { ordRoutes } from './routes.js';
import jobs from './jobs.js';
import { rebuildRanking } from './rank.js';
import { setRankScore } from './service.js';
import { rankScore } from './rank.js';
import { addDays, today } from '../../core/calendar.js';
import { refreshDietSnapshots, recomputeCutoffs } from './meals.js';

export default {
  code: 'ord',
  routes: ordRoutes,
  init: () => {
    setRankScore(rankScore); // ORD-T-12 replaces the slot 3 stub
    on('rating.changed', () => rebuildRanking(), 'ord.rebuildRankingOnRating');
    on('setting.changed', (e) => e.payload.key.startsWith('ord.rank.') && rebuildRanking(), 'ord.rebuildRankingOnSetting');
    // SUB design 5.6: HELD and SCHEDULED meals take the new needs; locked meals keep theirs.
    on('diet.changed', (e) => refreshDietSnapshots(e.payload.userId), 'ord.refreshDietSnapshots');
    // ORD-T-08: new cut-offs from tomorrow; today's never moves.
    on('cook.startTimeChanged', (e) => recomputeCutoffs({ cookId: e.payload.cookId, fromDate: e.payload.fromDate }), 'ord.recomputeCutoffs');
    on(
      'setting.changed',
      (e) => e.payload.key === 'cutoff.minutesBeforeCooking' && recomputeCutoffs({ fromDate: addDays(today(), 1) }),
      'ord.recomputeCutoffsOnSetting',
    );
  },
  jobs,
};
