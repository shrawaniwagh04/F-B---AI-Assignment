// MOD-01 IAM module object (IAM design Sections 5–7): routes under /api/v1 and the session
// resolver that core/auth.js uses on every request (IAM-T-06). No jobs: expired sessions
// are simply ignored by the resolver.

import { setSessionResolver } from '../../core/auth.js';
import { iamRoutes } from './routes.js';
import { resolveToken } from './session.js';

export default {
  code: 'iam',
  routes: iamRoutes,
  init: () => setSessionResolver(resolveToken),
};
