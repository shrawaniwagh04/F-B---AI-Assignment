// Module registry. Each module (added in its build slot, PLAN.md Section 2) exports:
//
//   export default {
//     code: 'iam',                 // module code, lower case
//     routes: () => Router,        // optional: Express router mounted under /api/v1
//     init: () => void,            // optional: subscribe bus handlers, set auth resolver, add upload rules
//     jobs: [ { name, schedule, run } ],   // optional: scheduler jobs (core/jobs.js)
//   };
//
// Settings keys are declared in server/seed/settings.js; seed data in server/seed/.
// Order follows the build order: MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12.

import iam from './iam/index.js';
import cook from './cook/index.js';
import sub from './sub/index.js';
import chg from './chg/index.js';
import ord from './ord/index.js';
import fin from './fin/index.js';
import bkp from './bkp/index.js';

export const modules = [iam, cook, sub, chg, ord, fin, bkp];

export default modules;
