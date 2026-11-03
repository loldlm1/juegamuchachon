# Ticket #31 integration review — 2026-11-02

Reviewer/merger: fresh `merge_issue31` agent. Read project AGENTS.md, installed hybrid `workflow/execute.md`, shared execution record, T04 ticket, worker evidence and execution preflight. Applied ECC `security-review`. No implementation fixes were required; no blocking correctness, security, regression or ticket-scope finding.

## Review

- Registration validates 3–20 ASCII letters/digits/underscores; nullable citext migration retains legacy accounts and uses database case-insensitive uniqueness and format constraints.
- Authenticated completion changes only the session owner's username. Account-before-token locks and a fresh validity check serialize one-time selection without resetting account identity, password, role, MFA, confirmation, consent, session deadlines, wallets or history. New POST uses the existing CSRF, body-bound and rate-limit pipeline.
- Competitive room/game entry and continued session validity require a persisted username; existing practice/wallet/auth rules remain compatible, and reserved legacy participants reach completion.
- Authorized game/result views resolve participation account IDs to username-only data, safely render names and use `Jugador` for historical missing names. No email fallback, public private-account lookup or privilege/mailbox proof introduced.
- Reviewed new PostgreSQL-backed HTTP/LiveView/Channel behavior and concurrency tests, browser label tests and existing fixture/probe updates. Later ranking/email-proof/password-login tickets retain their assigned scope.

## Merge

Integration before: `91036b4f0e0188741eda44e6729858623c3b9df6` on `spec/27-manual-qa-improvements`.

Worker: `e7c5ea92185a70e98b5e0beef605203cd1e095cf` on `worker/spec27-issue31`.

Command: `git merge --no-ff worker/spec27-issue31 -m 'Merge ticket #31 public usernames'`

Output: `Merge made by the 'ort' strategy.` No conflicts. 35 files changed, 658 insertions, 23 deletions.

Exact merge commit: `d68fd80aca1ec239990dc1b9b61ebf095fad5a05`.

Parents: `91036b4f0e0188741eda44e6729858623c3b9df6 e7c5ea92185a70e98b5e0beef605203cd1e095cf`.

## Merged verification

All checks ran in `/home/loldlm/elixir_projects/juegamuchachon`, using `ERL_FLAGS='+S 4:4'` and `MIX_TEST_PARTITION=spec27_base`. The preliminary `bin/mix-local --version` accepted these flags and reported OTP 28 `[smp:4:4]`, Mix 1.20.5. No raw `.envrc` was read or executed.

```sh
bin/mix-local test test/juegamuchachon_web/username_journey_test.exs test/juegamuchachon_web/username_concurrency_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon/accounts_test.exs test/juegamuchachon_web/account_journey_test.exs test/juegamuchachon_web/account_limits_test.exs test/juegamuchachon_web/live/user_live test/juegamuchachon_web/rooms_journey_test.exs test/juegamuchachon_web/rooms_readiness_live_test.exs test/juegamuchachon_web/practice_journey_test.exs test/juegamuchachon_web/owner_onboarding_test.exs test/juegamuchachon/owner_bootstrap_test.exs test/juegamuchachon/benchmarks
```

Exit 0; ExUnit seed `661365`, max_cases 8. Output: `Finished in 25.3 seconds (4.5s async, 20.7s sync)` / `Result: 157 passed`.

- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`: exit 0, PASS.
- `MIX_ENV=test bin/mix-local format --check-formatted`: exit 0, PASS.
- `git diff --check HEAD^1..HEAD`: exit 0, PASS.
- Final `git status --short --branch`: only `## spec/27-manual-qa-improvements`; integration tree clean.

Whole-suite coverage and browser/audit runs were not repeated by this merger; worker evidence remains `docs/work/spec27/issue-31.md`, and final assembled coverage is #44. This local merge does not claim target acceptance, deployment, mail receipt or final main merge.

After the focused checks, coordinator reported #28's broader integration run found three stale home-page email assertions in `user_session_controller_test.exs`; the #31 layout intentionally shows the username. That suite was outside this merger's selected test command. The #28 worker owns updating those assertions to username plus email exclusion while retaining authentication checks, then rerunning them. No duplicate fix was made here; this known test regression remains pending #28 evidence.

No shared execution-record edits, GitHub writes, application mail changes or worktree cleanup. Historical worktrees and worker's untracked `node_modules` symlink preserved. Coordinator may now update `docs/work/spec-27.md` and proceed with dependent tickets.
