// MOD-13 FIN referral rewards (FIN-T-09; FIN design 4.2 REFERRAL_REWARD; FR-08, PRM-RL-03).
// Called by MOD-04 PRM when a referral qualifies: Dabba credit to one person (EXP_REFERRAL +R ·
// SUB_CREDIT −R). The amount comes from PRM's setting; one reward per referral and person.

import { post } from './ledger.js';

export function postReferralReward(referralId, toUserId, amountPaise, conn) {
  return post(
    {
      type: 'REFERRAL_REWARD',
      sourceType: 'REFERRAL',
      sourceId: referralId,
      idempotencyKey: `REFERRAL_REWARD:referral:${referralId}:${toUserId}`,
      lines: [
        { account: 'EXP_REFERRAL', amountPaise },
        { account: 'SUB_CREDIT', partyId: toUserId, amountPaise: -amountPaise },
      ],
    },
    conn,
  );
}
