# Ecto security patch before staging

The coordinator selected this bounded fix after the pre-deployment audit found
Ecto3.14.2 affected by [GHSA-cxjx-vmm2-qr8r](https://github.com/elixir-ecto/ecto/security/advisories/GHSA-cxjx-vmm2-qr8r),
published2026-11-04. The maintainer identifies3.14.3 as patched; its
[release](https://github.com/elixir-ecto/ecto/releases/tag/v3.14.3) was checked
directly. This continues the approved spec46/admin amendment on PR60, retaining
immutable review baseline `fca48744c6aab723843178d94300b40856eb6285`.

Only the `ecto` entry in `mix.lock` changed,3.14.2→3.14.3 with Hex checksums.
`mix deps.update ecto` retained every other package and `mix.exs` unchanged.
Application, game/client, test and migration sources are unchanged by this fix.
Targeted source inspection found no `json_extract_path` or `splice` use; this
does not replace patching the affected dependency or convert the old audit to PASS.

## Actual RED/GREEN and validation

ECC TDD supplied the verification cycle; delegated Matt TDD and extra checkpoint
commits were not used. This lockfile-only fix uses the real dependency audit,
without manufacturing a test that asserts the chosen version.

| Check | Actual result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' bin/mix-local hex.audit` before the change | RED, exit1: Ecto3.14.2 HIGH advisory `EEF-CVE-2026-118391` / `GHSA-cxjx-vmm2-qr8r` |
| Same audit after the change | GREEN, exit0: no retired or security-advisory packages found |
| `MIX_ENV=test bin/mix-local compile --warnings-as-errors` | PASS, exit0, fresh owned build; existing vendor NimbleTOTP/xref warnings remain outside project compilation |
| `MIX_ENV=test bin/mix-local format --check-formatted`; `git diff --check` | PASS, exit0 |
| `MIX_ENV=test MIX_TEST_PARTITION=spec46_ecto_patch bin/mix-local test --cover --seed 529211` | PASS, exit0:743 passed,447.2s;90.41% whole-backend coverage, above80% policy |

The full run used Node24.16.0, `ERL_FLAGS='+S 4:4'`, real local PostgreSQL and a
fresh owned partition, with exclusive heavy-test ownership. Its frozen source
was `4c69bfb61c2babe9c9e271500d43ec6bec5208c7`, including independently accepted
auth integration0756973. Unchanged catch-up tests measured N2:0.409581s,
N3:0.681506s and N12:3.960733s under the original five-second caller. SMTP
deadlines/assertions and all test sources remained unchanged. No failure was
hidden by modifying a timeout or assertion.

The new staging provisioner measured96.15% in this whole-backend run. Existing
`Release` measured34.92%; successful isolated CLI/browser branches are not
included in that percentage. This run does not claim coverage of upstream Ecto
or new-image browser/target acceptance. Earlier auth/browser receipts remain
attributed to their actual dependency/source; the combined artifact rehearsal
and staging checks belong to the coordinator.

The initial package fetch timed out before changing the lockfile. A bounded
retry with `HEX_HTTP_CONCURRENCY=1 HEX_HTTP_TIMEOUT=120` succeeded; no global
configuration changed. That setup failure is separate from the intended audit
RED. The pinned esbuild0.25.4 executable was copied into the owned build with
its hash checked; builds/dependencies were not shared mutably.

Current integration4ec1a06 was merged after the full run. Its changes from0756973
were documentation only, independently checked against application/build/test
inputs; they do not relabel the measured source. Private mode0600 logs are in
the mode0700 directory
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/ecto-security-patch/`.
All owned audit/update/build/test sessions actually exited. No SSH target,
staging account, SMTP, production, image build or deployment action occurred in
this slice. Next: coordinator independently integrates this patch, then builds
and rehearses the new combined immutable artifact before the authorized rollout.
