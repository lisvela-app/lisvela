# Live RLS test report

A previous test used temporary A and B accounts against Supabase REST and Realtime. The accounts and their test data were removed afterward.

| Step | Result |
| --- | --- |
| A creates two lists, a task and a step | Passed |
| Uninvited B attempts reads and writes | Reads, inserts, updates and deletes were denied. A received an update; B received no events during the observation window. |
| B knows a list ID and attempts self-membership or invitation creation | Denied |
| B accepts an invitation | B saw only the invited list and received updates |
| A removes B | B could no longer read or update the list and received no new events during the observation window |

The absence of events was checked over limited observation windows. DELETE events are excluded from the publication because Supabase does not apply RLS to them.

To repeat the live test, configure the temporary test accounts required by `scripts/verify-live-rls.mjs`, run `npm run verify:live` against an authorized project and remove the test accounts afterward. Local tests run with `npm run verify:db`.
