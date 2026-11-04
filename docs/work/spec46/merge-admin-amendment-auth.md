# Independent integration: multi-admin and staging-agent authentication

**Authentication slice accepted locally; final release readiness remains
blocked by the inherited Ecto dependency advisory and the separate artifact /
target work.** No unresolved material authentication or selected-scope finding
was identified. No implementation or test was changed by this merger.

## Integration and source identity

- Approved scope: [pre-deployment amendment](admin-amendment.md), same spec46 /
  draft PR60. Original immutable review baseline remains
  `fca48744c6aab723843178d94300b40856eb6285`.
- Clean, pushed primary `6ab04a62dc1306edaa2d37cec93e8d313be60200`
  contains implementation `b077cdd`, the normal integration-docs merge `f0edf6d`
  and final evidence corrections. The final correction supersedes the preceding
  premature audit-success text; the actual audit failed as recorded below.
- Fresh isolated branch `worker/spec46-merge-admin-auth` started at coordinator
  integration `c7e18c3d83d88d08eb18334622c731295716ba6e`. Normal no-ff merge
  `cd9335137e9e7e7d46f803bb7c54bd359646d4ee` has exactly the primary tree,
  without conflict. The merger owns only this report; the coordinator's canonical
  `docs/work/spec-46.md` remains byte-identical to c7.
- The merged application, configuration, dependencies, assets, tests and
  deployment helpers exactly equal frozen full-suite source `f0edf6d`.
  All 27 source-peer manifest entries still match except the approved checklist
  updated by c7's documentation merge. Private source-peer report SHA256:
  `6aaa095345537fe37d76c1160fb7b61b4ead8a57775b6566112803fc44fe27cd`.
- All 27 earlier migrations and their formatter remain byte-identical to
  application source `990b8b2`. Sole addition
  `20261104010000_allow_multiple_administrators.exs` SHA256:
  `6880223cdb7cd9a2f604b348c9c254c44bea5aa441f49b9ef2b9e4e5732b13a6`.
  Independently recomputed build-format schema of 28 exact committed migration
  filenames/hashes:
  `448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1`.
  Game backend, browser assets and game channel remain unchanged from 990.

## Correctness, security and approved behavior

Read actual global/project instructions, installed recover/execute guidance,
approved checklist, glossary/ADRs and the independent source-peer evidence.
Applied ECC security-review and verification-loop guidance; no extra worker,
checkpoint series or nested orchestrator was used.

The new migration removes only the global admin index and narrowly extends the
existing complete-proof constraint. Exact text comparisons avoid citext case
widening; an explicit non-NULL username prevents SQL CHECK UNKNOWN admission.
Old migration bytes are preserved. The down migration fails transactionally
on incompatible data instead of deleting accounts or manufacturing proof.

Configured-owner bootstrap selects its configured email rather than an arbitrary
admin and preserves existing password, MFA and session rows. Trusted promotions
allow independent verified admins; public registration cannot assign its role or
technical-proof fields. No public promotion endpoint, role manager or generic
RBAC was introduced.

Technical eligibility consistently requires staging, the explicit default-off
capability, exact configured canonical email/username/proof address, admin role
and `staging_agent` provenance in memory and SQL. Production and copied flags
deny it. Genuine mailbox policy and public mail/token proof remain separate;
the UI says `Acceso técnico de staging`. Private provisioning refuses owner,
player/foreign/username collisions and wrong existing passwords. Matching retries
preserve credentials and authority; provisioning invents no terms, adult
declaration, login or MFA grant. Ordinary terms, independent TOTP/recovery,
fresh-auth, replay and revocation boundaries remain in force.

The persistent helper validates fixed trusted staging origin/identity, bounded
current-user 0700/0600 storage outside Git, nonsymlink paths and a single-link
regular file. It locks login and the complete browser operation, persists the
consumed TOTP period, verifies the actual account view and closes the context
before unlocking. Existing locks fail closed. Public documents contain only the
identity and private credential pointer; no owner credential/defaults or raw
`.envrc` were read or published during this review.

## Executed independent checks

Used the fresh merger checkout with its own copied build/dependencies, private
`.env.dev`, Node 24.16.0, `ERL_FLAGS='+S 4:4'` and new owned PostgreSQL partition
`admin_auth_merge` on existing local port 55476. Commands actually exited; no
background test or browser job remains.

| Check | Actual result |
| --- | --- |
| Focused PostgreSQL/public/auth/MFA command | **124/124 PASS**, seed291468; ExUnit30.7s, command69.608s including fresh compile/migrations |
| Persistent helper + historical bootstrap + owner observer, with 80% helper line threshold | **11/11 PASS**, command5.303s; helper84.75% lines /87.80% branches /88.89% functions |
| Touched helper, benchmark test and browser harness Node syntax | **4/4 PASS** |
| Test/dev `compile --warnings-as-errors` | **Both PASS**,4.316s /30.878s commands |
| `format --check-formatted`; explicit new-migration formatting | **Both PASS**,5.660s /3.792s commands |
| Source, migration, schema and unchanged test manifests; diff whitespace | **PASS** |

The 20-file ExUnit command selects staging-agent provision/input, configured-owner
bootstrap/concurrency/input, release promotion, admin promotion/recovery races,
email proof, benchmark verification, public admin MFA/recovery/lifetime/session
renewal, owner onboarding, email verification journeys/races, user auth, public
registration and wallet integrity. The wallet suite deliberately exercises a
rejected unbalanced ledger operation; its expected PostgreSQL error is not a
test failure. Full command arguments/results and raw logs are private under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/merge-admin-auth/`.

## Preserved worker evidence and measured limits

Independently read the actual logs indexed by
[worker authentication evidence](admin-amendment-auth.md), and verified exact
merged source equality before accepting their attribution:

- ECC intended RED/GREEN for multiple admins, technical provisioner/label,
  canonical identity, SQL NULL rejection and outside-Git private storage;
  final focused PostgreSQL37/37 and Node10/10 GREEN. Broken setup and the
  interrupted exploratory full run are explicitly excluded from intended RED
  or full PASS claims.
- Final unchanged-source full retry actually exited0: **743/743 PASS**, seed529211,
  fresh `admin_amendment_cover_retry`,451.3s, **90.41%** backend coverage and
  **96.15%** new staging-agent module. The earlier frozen attempt742/743 at90.38%
  failed the unchanged SMTP socket-notification100ms assertion; unchanged SMTP
  suite then passed9/9 under coverage. No timeout/test was relaxed.
- Original unchunked twelve-player public catch-up caller/test is unchanged;
  final full retry measured **3.910643s** within its existing5s caller limit.
- Actual local Chromium journey **1 PASS**: separate owner/agent ordinary
  password and terms/TOTP, isolated CLI provisioning/wrong-password denial,
  owner authority-row preservation, idempotent retry and serialized helper login.
  Four isolated CLI configuration/production/owner-collision guards passed.
  This is local loopback behavior evidence, not trusted staging HTTPS acceptance.
- New helper unit coverage84.75% excludes successful browser lines49–57; that
  path has the separate actual browser evidence, without an invented combined
  percentage. Existing Release module34.92% in backend coverage excludes its
  separately executed successful CLI/browser paths. No second whole-backend,
  whole-native or browser run is claimed by this merger.
- `npm audit --audit-level=high` exited0 with0 vulnerabilities. **Hex audit
  FAILED** for unchanged Ecto3.14.2: HIGH `EEF-CVE-2026-118391` /
  `GHSA-cxjx-vmm2-qr8r`, query-cache growth with interpolated JSON paths/splice
  lists. This amendment changes no dependency. Source review found no
  `json_extract_path` or `splice` usage; new SQL fragments have fixed structure.
  That finding does not turn the audit into PASS. Coordinator has assigned a
  separate dependency patch before artifact/release work.

## Remaining boundary

This accepts the auth slice and unlocks its dependent reviewed release-policy
work; it does **not** establish deployment readiness or target acceptance.
The coordinator must integrate the separate dependency fix, pin the new exact
forward transition, build a new immutable combined artifact, rehearse actual
old59023 preservation/admission and perform the authorized guarded staging
rollout plus real dedicated-agent enrollment and actual-artifact N12 evidence.
Historical990/f9 evidence retains its original attribution. No image, live
account, credential state, SSH/GitHub/target action, main merge, production,
cash or SMTP operation was performed by this merger.
