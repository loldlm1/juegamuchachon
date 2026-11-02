## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 61, 70, 74, 75, 76, 77. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Assemble the completed feature and operational evidence for one identifiable staging image, verify cross-feature integration and present the release for the owner's separate production decision.

## Acceptance criteria

- [ ] Identify the exact staging image digest, configuration/data assumptions and release contents; evidence applies to that artifact, not an earlier successful build.
- [ ] Run the assembled public workflow and browser checks covering account/terms, admin MFA/recovery, admission/readiness/reconnect, valid settlement versus void/refund, payment reconciliation, local practice and admin changes.
- [ ] Every feature ticket retains its own focused tests; this slice integrates/reruns evidence rather than postponing all correctness/security testing until the end.
- [ ] Run applicable actual-toolchain build/type/lint/tests and report measured coverage against the 80%+ policy with honest gaps; review security findings and resolve introduced failures without adding excluded audit/KYC features.
- [ ] Collect staging HTTPS/isolation, drain/rollback/storage, local restore and 24-plus-26 workload evidence; rerun checks invalidated by later merged changes.
- [ ] Preserve unavailable actual-game/prize/cash features and distinguish fixture metrics from real-game acceptance; do not silently waive missing behavior or invent a public game to pass review.
- [ ] Record the owner's separate approval of the tested staging version before any production promotion, and require applicable promotion authorization; this ticket prepares the review packet and performs no production deployment.

## Blocked by

- T05: Recover admin MFA without weakening the second factor
- T10: Recover saved results or fully refund interrupted Partidas
- T12: Reconcile uncertain simulated payments without duplicate effects
- T17: Drain, redeploy and roll back staging within storage limits
- T18: Verify single-copy local backup rotation and full restoration
- T19: Measure the staging workload of 24 competitors and 26 lobby users
