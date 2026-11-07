# Ticket 107 fixes before fresh quality measurements

Frozen instrumentation-free candidate [`7e602d6f4ba726b11e243be434157149504a4e3b`](https://github.com/loldlm1/juegamuchachon/commit/7e602d6f4ba726b11e243be434157149504a4e3b) contains the measured authorization optimization and a reproduced finite-ending correction. This is a source-review checkpoint, not ticket acceptance. Every [earlier workload failure](issue-107-candidate-comparison.md) and [trace failure](issue-107-visible-traces.md) remains recorded. Current execution stays in the single [record](../spec-97.md).

## Fresh authorization in one read

The [bounded component diagnosis](issue-107-resource-diagnosis.md) supports targeting four database round trips. Commit [`17ab95b`](https://github.com/loldlm1/juegamuchachon/commit/17ab95ba698cda0e8278be3f564c9ba67a5ba38c) joins the match, participant and room to the existing eligible-session query. It retains the verified-user predicate, exact session owner/context, strict 14-day cutoff, terms and username checks, fresh membership, enabled state and saved-contract validation. It introduces no cache or public payload change.

After actual 0.5 HTTP/LiveView/Channel state delivery succeeds, the bounded query assertion fails with four reads against one required: 0/1, 1.7s, seed274878. The same test passes with one read: 1/1, 1.5s, seed957657. Authority/freshness checks pass 22/22 in 9.8s, seed826403; saved-offer/readers/draining/incompatible-profile/finance checks pass 5/5 in 5.0s, seed325139. One earlier 21/22 attempt had a stale-struct fixture restoration error; the row is reloaded before restoration, and that failed coverage export is excluded.

Independent ECC security/source review finds no material correctness, security or regression issue. The public lifecycle bounds participation multiplicity; arbitrary direct database corruption is not a new guarantee. Query-plan efficiency and full workload effects remain unmeasured at this checkpoint. Private review: 3697 bytes, SHA256 `7fea2c9a077bb1f7847aa1564595993e87ed22d292645c5cda8a60bbd462cdf7`.

## Known durable ending after a queued call loses its runtime

Commit [`f155560`](https://github.com/loldlm1/juegamuchachon/commit/f155560) adds an unavailable fallback to the existing terminal helper. It first requires fresh authorization of an explicitly terminal persisted match status. The existing view then authorizes again before pushing the saved decision and returning `finished`. A persisted running match with a missing runtime cannot pass through its synthetic interrupted view. Unknown or revoked identities receive no private terminal state; genuine running/unavailable behavior and the default unauthorized path remain.

The deterministic public journey suspends the Session, queues its actual finite tick before the actual Channel input, then resumes it. Normal Session exit, persisted pending outcome, canonical terminal push and normal Channel close succeed before the original reply assertion fails with `unavailable` instead of `finished`.

The initial report overstated older-version coverage: selected 0.5 reproduced the defect, while the purported 0.2 fixture opened 0.1 and failed setup. No production correction preceded that discovery. Using the accepted explicit 0.2 quote/Room seam yields actual RED: two intended failures and two passing running/privacy controls, 2/4 passing in 5.2s, seed369679. These are saved 0.2 rules on the current runtime, not the exact original application. The correction passes all four cases in 4.7s, seed500115. It proves a fresh counterexample and does not retrospectively classify the five historical unavailable replies.

Independent source/security review finds no material issue; the second authorization prevents private delivery if authority changes after the durable guard. Private review: 3733 bytes, SHA256 `9ffea0d63793e5e87fd7c406670c1402882a28de1d5e40ab2ece72ac6cda9a49`.

## Checkpoint and remaining gates

Final affected checks pass 26/26 in 12.2s, seed83365. Passing-only current Games coverage is 55/66 lines (83.33%), Channel 80/96 (83.33%). Test/dev warning-error compilation, global formatting and diff checks pass. These results do not establish whole-application coverage.

Root verifies the only product delta from the prior candidate is Games and GameChannel; Collector, assets, profiles, configuration, migrations and versions retain their prior bytes. Temporary diagnostic e873 is excluded. All eleven shared measurement helpers still match reviewed original freeze818bf4a.

Fresh quality runs are authorized sequentially: N12 plus separate Práctica with capture enabled exactly as the reviewed original trace; regional and resource v6 with capture disabled. Every fixed ceiling, minimum two qualified samples, error predicate, input policy and whole-window output remains. No profile has supplied a post-fix verdict here. Required passing quality, final tuning/parity/compatibility, independent 107 integration, 109 and final combined reviews/checks remain. No staging deployment, release or final main merge occurs.
