# Approved pre-deployment amendment: multiple administrators and staging agent

The owner requested2026-11-04 that the single-administrator database restriction
be removed before deployment, then authorized a persistent staging administrator
for future agents without mailbox/MFA handling by the human. Public documents
will contain the nonsecret account identity and credential-file pointer; secrets
remain in a persistent current-user0700/0600 file outside Git. This is an
explicit amendment to the original account-flow exclusion, not a new game or
creation of the deferred art/performance story. Deployment authorization extends
to the newly reviewed combined candidate; main merge/production/cash/SMTP remain
excluded. The human reports both old admission/practice gates closed.

## Selected checklist

- Remove the global one-admin unique index and narrowly extend the existing
  email-provenance CHECK for the fixed staging technical identity with one migration
  `20261104010000_allow_multiple_administrators.exs`; keep canonical byte equality
  explicit despite PostgreSQL citext and preserve all earlier
  migration bytes and existing accounts/passwords/MFA/sessions/history. Keep
  player/admin role validation and all normal protected boundaries. Old binaries
  remain ineligible for the new forward policy; never drop the index ad hoc.
- Make configured-owner bootstrap idempotent in a database containing several
  administrators; locate its configured identity rather than an arbitrary admin.
  Explicit trusted promotion may add verified administrators. Public registration
  cannot select/promote its role. No role-management UI or generic RBAC project.
- Add an operator-only, default-off **staging** agent provisioner for one explicitly
  configured technical identity (`STAGING_AGENT_ENABLED`, `STAGING_AGENT_EMAIL`).
  Use distinct `staging_agent` provenance rather than claiming SMTP mailbox proof.
  Its acceptance requires staging + exact configured identity, consistently in
  public account/admin/financial admission predicates; production ignores/refuses
  it. Preserve genuine-mailbox policy for ordinary accounts. Never make arbitrary
  fake-mail users administrators or accept this source publicly.
- Provision only a new dedicated admin with its own generated password; refuse
  owner identity, existing player/foreign-account collisions and wrong existing
  credentials. Repeating the matching operation preserves its password/MFA.
  Complete ordinary terms/onboarding and real TOTP enrollment/login in the agent
  browser. No fabricated MFA grants, owner-password/MFA reset or public shortcut.
- Persist the agent's own password, TOTP/recovery material and nonsecret target
  identity outside the checkout under the active Codex home; document the account
  and safe file path in project instructions for future agents. Serialize agent
  login/operations; never print or commit secrets. No SMTP message is needed.
- Extend admission with a separately named **pinned** multi-admin transition:
  original22 base + immutable Snake five additions + this new migration. Preserve
  existing format3/format4 transitions unchanged; use an explicit new transition
  selector if format4 supports both exact families. No wildcard schema/migration,
  ancestry, role, history, image-count, backup/drain or timeout relaxation.
- Test meaningful multi-admin/provisioning/MFA/production-denial behavior using
  ECC RED/GREEN and actual PostgreSQL, review independently, then build a new
  immutable artifact. Rehearse actual59023→new auth/MFA/history/financial/game
  preservation before new admission. Earlier990/f9 proofs remain attributed;
  they cannot identify the new image. Run required stagedN12 proof on the actual
  combined artifact, restore temporary fixture/collector flags and leave the
  ordinary Snake capability available for human QA.

## Execution boundaries

Immutable original review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. Same integration branch/PR60/spec46;
coordinator alone owns canonical record/shared issue/PR. New implementation and
review-fix workers use `ecc:tdd-workflow` **instead of** delegated Matt TDD, with
no nested ECC orchestration or optional checkpoint series. Fresh independent
mergers integrate accepted slices; required missing artifact/target evidence
keeps the PR draft. No live cutover until the replacement artifact is concrete.

Initial live preflight is private under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/staging-deploy-20261104/`:
old59023/22/format3 healthy,4 users/one admin, no waiting/nonterminal/pending/held
money, fake mail, new validated backup18:30:50UTC (58,866bytes). Recheck after
closure and immediately before actual cutover; preserve the single-backup policy.

## Approved low-cost friend QA access

On2026-11-04 the owner chose12 pre-created staging player accounts instead of
adding SMTP/public signup work, then requested simple login identities and one
easy shared password. The existing login accepts usernames: use `amigo01`
through `amigo12`, chosen at account creation, with separate synthetic
`bench-<owned UUID>-<index>@example.test` protocol addresses. Generate the
separate human-QA cohort only after the measured acceptance cohort has been
cleaned. Preserve its exact ownership manifest and private credentials; do not
include passwords in Git/public documents or reuse administrator credentials.
Use existing account registration, dedicated isolated verification and simulated
funding contexts; no raw proof/password SQL or public verification bypass.

This adds no product patch, broad test cycle or second deployment. Keep the
staging fake-mail/Mock guards and explicit `ROOMS_FIXTURE_ENABLED` plus
`BENCHMARK_FIXTURES_ENABLED` enabled for these bounded synthetic identities,
while restoring `BENCHMARK_ENABLED=false` and removing the temporary collector
run. Keep the internal fixture game's ordinary availability closed. The owner
and agents may use the retained QA accounts for normal game testing; retain
their test history until separately requested cleanup. Genuine personal-email
signup/delivery is outside this shortcut. The ordinary agent account remains
independent with private normal MFA.
